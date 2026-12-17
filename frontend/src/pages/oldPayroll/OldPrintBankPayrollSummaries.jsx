import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import LetterHead from '../../components/encaps/print/LetterHead.jsx';
import Th from '../../components/ui/print-table/Th.jsx';
import Td from '../../components/ui/print-table/Td.jsx';
import Signature from '../../components/ui/Signature.jsx';
import { Link } from 'react-router-dom';
import PayrollService from '../../services/PayrollService.js';

const OldPrintBankPayrollSummaries = () => {
  const [searchParams] = useSearchParams();
  const [trackList, setTrackList] = useState([]);
  const [loading, setLoading] = useState(false);

  // Extracting parameters from the URL
  const sectorIds = searchParams.get('sectorId');
  const month = searchParams.get('month');
  const paymentMethod = searchParams.get('paymentMethod');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [year, monthValue] = month.split('-');
        const monthString = `${year}-${monthValue}`;
        const sectorIdArray = sectorIds ? sectorIds.split(',') : [];
        // Fetch data using the parameters from the URL
        const data = await new PayrollService().getBankListPayrolls(
          sectorIdArray,
          monthString,
          paymentMethod
        );
        setTrackList(data);
      } catch (err) {
        console.log('Error fetching data:', err);
      }
      setLoading(false);
    };

    fetchData();
  }, [sectorIds, month, paymentMethod]);

  return (
    <div>
      <LetterHead />
      <div className='flex print:hidden gap-4'>
        <Button
          onClick={() => window.print()}
          text={'Print'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm'
          textColor='text-black'
        />
        <Link to='/old-bank-payroll-summaries'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      <br />
      <h4>Bank Payroll Summaries</h4>
      <br />
      {trackList.length > 0 && (
        <table className='w-full'>
          <thead>
            <tr>
              <Th>SN</Th>
              <Th>Sector</Th>
              <Th>Month</Th>
              <Th>Bank Name</Th>
              <Th>Bank Branch</Th>
              <Th>Account Holder</Th>
              <Th>Account No</Th>
              <Th>Routing No</Th>
              <Th>Basics</Th>
              <Th>Salary Gross</Th>
              <Th>Net Receivable</Th>
              <Th>Payment Method</Th>
            </tr>
          </thead>
          <tbody>
            {trackList.map((item, index) => (
              <tr key={index}>
                <Td>{index + 1}</Td>
                <Td>{item.sectorName || 'N/A'}</Td>
                <Td>{item.month}</Td>
                <Td>{item.bankName}</Td>
                <Td>{item.bankBranch}</Td>
                <Td>{item.accountHolder}</Td>
                <Td>{item.accountNo}</Td>
                <Td>{item.routingNo}</Td>
                <Td>{item.basics}</Td>
                <Td>{item.sGross}</Td>
                <Td>{item.netReceivable}</Td>
                <Td>{item.paymentMethod}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className='grid grid-cols-3 gap-6'>
        <div>
          <Signature name='Prepared By' />
        </div>
        <div>
          <Signature name='Authorized By' />
        </div>
        <div>
          <Signature name='Approved By' />
        </div>
      </div>
    </div>
  );
};

export default OldPrintBankPayrollSummaries;
